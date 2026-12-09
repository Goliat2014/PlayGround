extends Node
class_name BattleManager

enum State { START, PLAYER_TURN, ENEMY_TURN, CAPTURE_ANIM, EVOLUTION, VICTORY, DEFEAT }

signal state_changed(new_state: State)
signal message_requested(text: String)
signal health_changed(side: String, current_hp: int, maximum_hp: int)
signal energy_changed(side: String, current_energy: int, maximum_energy: int)
signal move_resolved(attacker: String, move_name: String, damage: int, effectiveness: float, critical: bool)
signal capture_shake(shake_number: int, held: bool)
signal capture_completed(monster: MonsterData, success: bool)
signal experience_awarded(monster: MonsterData, amount: int, new_level: int)
signal evolution_requested(monster: MonsterData, next_species_id: String)
signal battle_finished(victory: bool)

const TYPE_CHART: Dictionary = {
	"Fire": {"Fire": 0.5, "Water": 0.5, "Cyber": 1.0, "Earth": 1.0, "Shadow-Dragon": 1.0, "Solar-Phoenix": 0.5},
	"Water": {"Fire": 2.0, "Water": 0.5, "Cyber": 1.0, "Earth": 2.0, "Shadow-Dragon": 1.0, "Solar-Phoenix": 1.0},
	"Cyber": {"Fire": 1.0, "Water": 1.0, "Cyber": 0.5, "Earth": 0.5, "Shadow-Dragon": 2.0, "Solar-Phoenix": 1.0},
	"Earth": {"Fire": 2.0, "Water": 0.5, "Cyber": 2.0, "Earth": 0.5, "Shadow-Dragon": 1.0, "Solar-Phoenix": 1.0},
	"Shadow-Dragon": {"Fire": 1.0, "Water": 1.0, "Cyber": 0.5, "Earth": 1.0, "Shadow-Dragon": 2.0, "Solar-Phoenix": 0.5},
	"Solar-Phoenix": {"Fire": 2.0, "Water": 1.0, "Cyber": 1.0, "Earth": 1.0, "Shadow-Dragon": 2.0, "Solar-Phoenix": 0.5}
}
const DISC_MULTIPLIERS: Dictionary = {"Standard Disc": 1.0, "Cyber-Lock Disc": 2.0, "Sovereign Gold Disc": 4.0}
const STATUS_FACTORS: Dictionary = {"none": 1.0, "burn": 1.15, "slow": 1.20, "stun": 1.35, "sleep": 1.50}

var state: State = State.START
var player_monster: MonsterData
var enemy_monster: MonsterData
var enemy_is_boss: bool = false
var enemy_status: String = "none"
var player_status: String = "none"
var enemy_status_turns: int = 0
var player_status_turns: int = 0
var player_guard_turns: int = 0
var enemy_guard_turns: int = 0
var rng: RandomNumberGenerator = RandomNumberGenerator.new()

func _ready() -> void:
	rng.randomize()

func begin_battle(enemy: MonsterData, is_boss: bool = false) -> bool:
	if enemy == null:
		message_requested.emit("No valid opponent was provided.")
		return false
	player_monster = PartyManager.get_active_monster()
	if player_monster == null:
		message_requested.emit("No able creature is available. Visit a Healing Shrine.")
		return false
	enemy_monster = enemy
	enemy_is_boss = is_boss or enemy.capture_rate <= 0.0
	if player_monster.current_hp <= 0:
		player_monster.current_hp = player_monster.effective_stat("HP")
	player_monster.current_energy = clampi(player_monster.current_energy, 0, 10)
	enemy_monster.current_hp = enemy_monster.effective_stat("HP")
	enemy_monster.current_energy = 10
	enemy_status = "none"
	player_status = "none"
	enemy_status_turns = 0
	player_status_turns = 0
	player_guard_turns = 0
	enemy_guard_turns = 0
	_set_state(State.START)
	health_changed.emit("player", player_monster.current_hp, player_monster.effective_stat("HP"))
	health_changed.emit("enemy", enemy_monster.current_hp, enemy_monster.effective_stat("HP"))
	message_requested.emit("A wild %s challenges you!" % enemy_monster.display_name)
	_set_state(State.PLAYER_TURN)
	return true

func choose_move(move_index: int) -> void:
	if state != State.PLAYER_TURN or player_monster == null or enemy_monster == null:
		return
	if move_index < 0 or move_index >= player_monster.moves.size():
		message_requested.emit("That move slot is unavailable.")
		return
	var move: MoveData = player_monster.moves[move_index]
	if player_monster.current_energy < move.energy_cost:
		message_requested.emit("Not enough energy for %s." % move.move_name)
		return
	player_monster.current_energy -= move.energy_cost
	energy_changed.emit("player", player_monster.current_energy, 10)
	_perform_move(player_monster, enemy_monster, move, "player")
	if enemy_monster.current_hp <= 0:
		_resolve_victory()
		return
	_advance_enemy_turn()

func use_item(item_name: String) -> void:
	if state != State.PLAYER_TURN:
		return
	if item_name == "Potion":
		if not PartyManager.consume_item(item_name):
			message_requested.emit("You have no Potions.")
			return
		var maximum_hp: int = player_monster.effective_stat("HP")
		var restored: int = mini(35, maximum_hp - player_monster.current_hp)
		if restored <= 0:
			PartyManager.add_item(item_name)
			message_requested.emit("Your active creature is already at full HP.")
			return
		player_monster.current_hp += restored
		health_changed.emit("player", player_monster.current_hp, maximum_hp)
		message_requested.emit("Potion restored %d HP." % restored)
		_advance_enemy_turn()
		return
	if DISC_MULTIPLIERS.has(item_name):
		_throw_disc(item_name)
		return
	message_requested.emit("That item cannot be used in battle.")

func switch_party_member(party_index: int) -> bool:
	if state != State.PLAYER_TURN or party_index < 0 or party_index >= PartyManager.party.size():
		return false
	var selected: MonsterData = PartyManager.party[party_index]
	if selected == player_monster or selected.current_hp <= 0:
		message_requested.emit("Choose a different able creature.")
		return false
	player_monster = selected
	player_monster.current_energy = clampi(player_monster.current_energy, 0, 10)
	health_changed.emit("player", player_monster.current_hp, player_monster.effective_stat("HP"))
	energy_changed.emit("player", player_monster.current_energy, 10)
	message_requested.emit("%s enters the arena." % player_monster.display_name)
	_advance_enemy_turn()
	return true

func retreat() -> void:
	if state != State.PLAYER_TURN or enemy_is_boss:
		message_requested.emit("There is no escape from this arena.")
		return
	if rng.randf() < 0.75:
		_set_state(State.DEFEAT)
		message_requested.emit("You retreated safely.")
		battle_finished.emit(false)
	else:
		message_requested.emit("The escape route was blocked!")
		_advance_enemy_turn()

func _throw_disc(disc_name: String) -> void:
	if enemy_is_boss:
		message_requested.emit("Apex creatures cannot be captured.")
		return
	if not PartyManager.consume_item(disc_name):
		message_requested.emit("You do not have a %s." % disc_name)
		return
	_set_state(State.CAPTURE_ANIM)
	var hp_ratio: float = clampf(float(enemy_monster.current_hp) / float(maxi(1, enemy_monster.effective_stat("HP"))), 0.0, 1.0)
	var status_factor: float = float(STATUS_FACTORS.get(enemy_status, 1.0))
	var chance: float = clampf(enemy_monster.capture_rate * float(DISC_MULTIPLIERS[disc_name]) * (0.25 + 0.75 * (1.0 - hp_ratio)) * status_factor, 0.03, 0.95)
	var shake_threshold: float = 1.0 - pow(chance, 1.0 / 3.0)
	message_requested.emit("%s deployed — stabilizing target…" % disc_name)
	var held: bool = true
	for shake_number: int in range(1, 4):
		await get_tree().create_timer(0.65).timeout
		held = rng.randf() >= shake_threshold
		capture_shake.emit(shake_number, held)
		if not held:
			break
	if held:
		PartyManager.add_monster(enemy_monster)
		message_requested.emit("Capture confirmed: %s joined your Archive." % enemy_monster.display_name)
		capture_completed.emit(enemy_monster, true)
		_set_state(State.VICTORY)
		battle_finished.emit(true)
	else:
		message_requested.emit("The creature broke free!")
		capture_completed.emit(enemy_monster, false)
		_advance_enemy_turn()

func _advance_enemy_turn() -> void:
	if state == State.VICTORY or state == State.DEFEAT:
		return
	_set_state(State.ENEMY_TURN)
	await get_tree().create_timer(0.35).timeout
	if enemy_status == "sleep" or enemy_status == "stun":
		message_requested.emit("%s cannot move!" % enemy_monster.display_name)
		_tick_status("enemy")
		_regenerate_energy()
		_set_state(State.PLAYER_TURN)
		return
	if enemy_monster.moves.is_empty():
		message_requested.emit("%s gathers energy." % enemy_monster.display_name)
	else:
		var available_moves: Array[MoveData] = []
		for move: MoveData in enemy_monster.moves:
			if enemy_monster.current_energy >= move.energy_cost:
				available_moves.append(move)
		if available_moves.is_empty():
			enemy_monster.current_energy = mini(10, enemy_monster.current_energy + 2)
			message_requested.emit("%s recovers energy." % enemy_monster.display_name)
		else:
			var chosen_move: MoveData = available_moves[rng.randi_range(0, available_moves.size() - 1)]
			enemy_monster.current_energy -= chosen_move.energy_cost
			energy_changed.emit("enemy", enemy_monster.current_energy, 10)
			_perform_move(enemy_monster, player_monster, chosen_move, "enemy")
			if player_monster.current_hp <= 0:
				if not _replace_fainted_player():
					_set_state(State.DEFEAT)
					message_requested.emit("Your squad has no able creatures left.")
					battle_finished.emit(false)
					return
	_tick_status("player")
	_tick_status("enemy")
	_regenerate_energy()
	if state != State.DEFEAT and state != State.VICTORY:
		_set_state(State.PLAYER_TURN)

func _perform_move(attacker: MonsterData, defender: MonsterData, move: MoveData, side: String) -> void:
	message_requested.emit("%s used %s!" % [attacker.display_name, move.move_name])
	if rng.randi_range(0, 99) >= move.accuracy:
		move_resolved.emit(side, move.move_name, 0, 1.0, false)
		message_requested.emit("The attack missed.")
		return
	if move.power <= 0:
		_apply_status(move.status_effect, side)
		move_resolved.emit(side, move.move_name, 0, 1.0, false)
		return
	var level_term: int = floori((2.0 * float(attacker.level) / 5.0) + 2.0)
	var attack_stat: int = attacker.effective_stat("ATK")
	var defense_stat: int = defender.effective_stat("DEF")
	var base_damage: int = floori((float(level_term * move.power) * float(attack_stat) / float(maxi(1, defense_stat))) / 50.0) + 2
	var stab: float = 1.5 if attacker.elements.has(move.element) else 1.0
	var effectiveness: float = 1.0
	var attack_row: Dictionary = TYPE_CHART.get(move.element, {})
	for defending_element: String in defender.elements:
		effectiveness *= float(attack_row.get(defending_element, 1.0))
	var critical: bool = rng.randi_range(1, 16) == 1
	var critical_factor: float = 1.5 if critical else 1.0
	var variance: float = float(rng.randi_range(85, 100)) / 100.0
	var damage: int = 0 if effectiveness == 0.0 else maxi(1, floori(float(base_damage) * stab * effectiveness * critical_factor * variance))
	if defender == enemy_monster and enemy_guard_turns > 0:
		damage = floori(float(damage) * 0.5)
		enemy_guard_turns -= 1
	elif defender == player_monster and player_guard_turns > 0:
		damage = floori(float(damage) * 0.5)
		player_guard_turns -= 1
	defender.current_hp = maxi(0, defender.current_hp - damage)
	var defender_side: String = "enemy" if defender == enemy_monster else "player"
	health_changed.emit(defender_side, defender.current_hp, defender.effective_stat("HP"))
	move_resolved.emit(side, move.move_name, damage, effectiveness, critical)
	if effectiveness > 1.0:
		message_requested.emit("A super-effective strike!")
	elif effectiveness < 1.0 and effectiveness > 0.0:
		message_requested.emit("The target resisted the hit.")
	if move.status_effect != "none" and defender.current_hp > 0:
		_apply_status(move.status_effect, side)

func _apply_status(effect: String, source_side: String) -> void:
	var target_is_enemy: bool = source_side == "player"
	if effect.begins_with("guard:"):
		var duration: int = int(effect.get_slice(":", 1))
		if source_side == "player":
			player_guard_turns = duration
		else:
			enemy_guard_turns = duration
		message_requested.emit("A protective guard was raised.")
		return
	if effect.begins_with("heal:"):
		var amount: int = int(effect.get_slice(":", 1))
		if source_side == "player":
			player_monster.current_hp = mini(player_monster.effective_stat("HP"), player_monster.current_hp + amount)
			health_changed.emit("player", player_monster.current_hp, player_monster.effective_stat("HP"))
		else:
			enemy_monster.current_hp = mini(enemy_monster.effective_stat("HP"), enemy_monster.current_hp + amount)
			health_changed.emit("enemy", enemy_monster.current_hp, enemy_monster.effective_stat("HP"))
		message_requested.emit("Restorative energy returned.")
		return
	if effect.begins_with("burn:") or effect.begins_with("slow:") or effect.begins_with("stun:") or effect.begins_with("sleep:") or effect.begins_with("weaken:"):
		var status_name: String = effect.get_slice(":", 0)
		var duration_value: int = maxi(1, int(effect.get_slice(":", 1)))
		if target_is_enemy:
			enemy_status = status_name
			enemy_status_turns = duration_value
		else:
			player_status = status_name
			player_status_turns = duration_value
		message_requested.emit("%s is afflicted with %s." % [enemy_monster.display_name if target_is_enemy else player_monster.display_name, status_name])

func _tick_status(side: String) -> void:
	if side == "player" and player_status_turns > 0:
		player_status_turns -= 1
		if player_status == "burn" and player_monster.current_hp > 0:
			player_monster.current_hp = maxi(0, player_monster.current_hp - maxi(1, floori(float(player_monster.effective_stat("HP")) * 0.05)))
			health_changed.emit("player", player_monster.current_hp, player_monster.effective_stat("HP"))
		if player_status_turns == 0: player_status = "none"
	elif side == "enemy" and enemy_status_turns > 0:
		enemy_status_turns -= 1
		if enemy_status == "burn" and enemy_monster.current_hp > 0:
			enemy_monster.current_hp = maxi(0, enemy_monster.current_hp - maxi(1, floori(float(enemy_monster.effective_stat("HP")) * 0.05)))
			health_changed.emit("enemy", enemy_monster.current_hp, enemy_monster.effective_stat("HP"))
		if enemy_status_turns == 0: enemy_status = "none"

func _regenerate_energy() -> void:
	player_monster.current_energy = mini(10, player_monster.current_energy + 2)
	enemy_monster.current_energy = mini(10, enemy_monster.current_energy + 2)
	energy_changed.emit("player", player_monster.current_energy, 10)
	energy_changed.emit("enemy", enemy_monster.current_energy, 10)

func _replace_fainted_player() -> bool:
	for monster: MonsterData in PartyManager.party:
		if monster.current_hp > 0:
			player_monster = monster
			health_changed.emit("player", player_monster.current_hp, player_monster.effective_stat("HP"))
			energy_changed.emit("player", player_monster.current_energy, 10)
			message_requested.emit("%s steps into the arena." % player_monster.display_name)
			return true
	return false

func _resolve_victory() -> void:
	_set_state(State.VICTORY)
	message_requested.emit("%s is defeated!" % enemy_monster.display_name)
	var award: int = floori((float(enemy_monster.level * 20) + float(enemy_monster.base_hp + enemy_monster.base_attack + enemy_monster.base_defense + enemy_monster.base_speed) / 10.0))
	player_monster.experience += award
	var previous_level: int = player_monster.level
	while player_monster.level < 100 and player_monster.experience >= player_monster.maximum_experience(player_monster.level + 1):
		player_monster.level += 1
	experience_awarded.emit(player_monster, award, player_monster.level)
	if player_monster.level > previous_level:
		player_monster.current_hp = mini(player_monster.effective_stat("HP"), player_monster.current_hp + 2 * (player_monster.level - previous_level))
		message_requested.emit("%s reached level %d!" % [player_monster.display_name, player_monster.level])
		if player_monster.evolution_level > 0 and player_monster.level >= player_monster.evolution_level and not player_monster.evolves_into.is_empty():
			_set_state(State.EVOLUTION)
			evolution_requested.emit(player_monster, player_monster.evolves_into)
	battle_finished.emit(true)
	PartyManager.save_game()

func complete_evolution(evolved_data: MonsterData) -> void:
	if state != State.EVOLUTION or evolved_data == null:
		return
	var old_level: int = player_monster.level
	var old_experience: int = player_monster.experience
	var old_hp: int = player_monster.current_hp
	var index: int = PartyManager.party.find(player_monster)
	if index < 0:
		return
	evolved_data.level = old_level
	evolved_data.experience = old_experience
	evolved_data.current_hp = mini(evolved_data.effective_stat("HP"), old_hp)
	PartyManager.party[index] = evolved_data
	player_monster = evolved_data
	PartyManager.party_changed.emit()
	message_requested.emit("Evolution complete: %s!" % evolved_data.display_name)
	_set_state(State.VICTORY)

func _set_state(next_state: State) -> void:
	state = next_state
	state_changed.emit(state)
