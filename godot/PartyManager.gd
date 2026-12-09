extends Node

signal party_changed
signal inventory_changed
signal save_completed(path: String)
signal load_completed(success: bool, message: String)

const PARTY_LIMIT: int = 6
const STORAGE_LIMIT: int = 300
const SAVE_PATH: String = "user://aetheria_save.json"

var party: Array[MonsterData] = []
var storage: Array[MonsterData] = []
var inventory: Dictionary = {
	"Potion": 5,
	"Standard Disc": 8,
	"Cyber-Lock Disc": 2,
	"Sovereign Gold Disc": 0
}
var story_flags: Dictionary = {}
var player_position: Vector2 = Vector2.ZERO

func get_active_monster() -> MonsterData:
	for monster: MonsterData in party:
		if monster.current_hp > 0:
			return monster
	return null

func add_monster(monster: MonsterData) -> bool:
	if party.size() < PARTY_LIMIT:
		party.append(monster)
		party_changed.emit()
		return true
	if storage.size() >= STORAGE_LIMIT:
		return false
	storage.append(monster)
	party_changed.emit()
	return true

func move_from_storage(storage_index: int) -> bool:
	if storage_index < 0 or storage_index >= storage.size() or party.size() >= PARTY_LIMIT:
		return false
	party.append(storage[storage_index])
	storage.remove_at(storage_index)
	party_changed.emit()
	return true

func move_to_storage(party_index: int) -> bool:
	if party_index < 0 or party_index >= party.size() or storage.size() >= STORAGE_LIMIT or party.size() <= 1:
		return false
	party[party_index].current_hp = maxi(0, party[party_index].current_hp)
	storage.append(party[party_index])
	party.remove_at(party_index)
	party_changed.emit()
	return true

func switch_party_members(first_index: int, second_index: int) -> bool:
	if first_index < 0 or second_index < 0 or first_index >= party.size() or second_index >= party.size():
		return false
	var creature: MonsterData = party[first_index]
	party[first_index] = party[second_index]
	party[second_index] = creature
	party_changed.emit()
	return true

func heal_party() -> void:
	for monster: MonsterData in party:
		monster.current_hp = monster.effective_stat("HP")
		monster.current_energy = 10
	party_changed.emit()

func has_item(item_name: String, amount: int = 1) -> bool:
	return int(inventory.get(item_name, 0)) >= amount

func add_item(item_name: String, amount: int = 1) -> void:
	inventory[item_name] = maxi(0, int(inventory.get(item_name, 0)) + amount)
	inventory_changed.emit()

func consume_item(item_name: String, amount: int = 1) -> bool:
	if amount <= 0 or not has_item(item_name, amount):
		return false
	inventory[item_name] = int(inventory[item_name]) - amount
	inventory_changed.emit()
	return true

func save_game() -> bool:
	var party_data: Array[Dictionary] = []
	var storage_data: Array[Dictionary] = []
	for monster: MonsterData in party:
		party_data.append(monster.to_dictionary())
	for monster: MonsterData in storage:
		storage_data.append(monster.to_dictionary())
	var payload: Dictionary = {
		"version": 1,
		"party": party_data,
		"storage": storage_data,
		"inventory": inventory.duplicate(true),
		"story_flags": story_flags.duplicate(true),
		"player_position": {"x": player_position.x, "y": player_position.y}
	}
	var file: FileAccess = FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if file == null:
		push_error("Unable to open save file: %s" % FileAccess.get_open_error())
		return false
	file.store_string(JSON.stringify(payload, "\t"))
	file.close()
	save_completed.emit(SAVE_PATH)
	return true

func load_game() -> bool:
	if not FileAccess.file_exists(SAVE_PATH):
		load_completed.emit(false, "No save file exists yet.")
		return false
	var file: FileAccess = FileAccess.open(SAVE_PATH, FileAccess.READ)
	if file == null:
		load_completed.emit(false, "The save file could not be opened.")
		return false
	var parsed: Variant = JSON.parse_string(file.get_as_text())
	file.close()
	if not parsed is Dictionary or int(parsed.get("version", 0)) != 1:
		load_completed.emit(false, "The save file is invalid or from an unsupported version.")
		return false
	var loaded_party: Array[MonsterData] = []
	var loaded_storage: Array[MonsterData] = []
	var party_value: Variant = parsed.get("party", [])
	var storage_value: Variant = parsed.get("storage", [])
	if party_value is Array:
		for entry: Variant in party_value:
			if entry is Dictionary and loaded_party.size() < PARTY_LIMIT:
				loaded_party.append(MonsterData.from_dictionary(entry))
	if storage_value is Array:
		for entry: Variant in storage_value:
			if entry is Dictionary and loaded_storage.size() < STORAGE_LIMIT:
				loaded_storage.append(MonsterData.from_dictionary(entry))
	party = loaded_party
	storage = loaded_storage
	var inventory_value: Variant = parsed.get("inventory", {})
	if inventory_value is Dictionary:
		inventory = inventory_value.duplicate(true)
	var flags_value: Variant = parsed.get("story_flags", {})
	if flags_value is Dictionary:
		story_flags = flags_value.duplicate(true)
	var position_value: Variant = parsed.get("player_position", {})
	if position_value is Dictionary:
		player_position = Vector2(float(position_value.get("x", 0.0)), float(position_value.get("y", 0.0)))
	party_changed.emit()
	inventory_changed.emit()
	load_completed.emit(true, "Archive restored.")
	return true
