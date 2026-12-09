extends Resource
class_name MonsterData

@export var species_id: String = ""
@export var display_name: String = ""
@export var elements: PackedStringArray = PackedStringArray()
@export var base_hp: int = 10
@export var base_attack: int = 5
@export var base_defense: int = 5
@export var base_speed: int = 5
@export_range(1, 100, 1) var level: int = 1
@export_range(0, 1000000000, 1) var experience: int = 0
@export var current_hp: int = 0
@export_range(0, 10, 1) var current_energy: int = 10
@export var passive_ability: String = ""
@export var evolution_level: int = 0
@export var evolves_into: String = ""
@export var growth_rate: String = "Balanced"
@export_range(0.0, 1.0, 0.01) var capture_rate: float = 0.5
@export var visual_description: String = ""
@export var moves: Array[MoveData] = []

func effective_stat(stat_name: String, iv: int = 15) -> int:
	var base_value: int = base_hp
	match stat_name:
		"HP": base_value = base_hp
		"ATK": base_value = base_attack
		"DEF": base_value = base_defense
		"SPD": base_value = base_speed
		_: return 1
	return maxi(1, floori(float(base_value) * (1.0 + 0.045 * float(level - 1)) * (1.0 + 0.10 * float(clampi(iv, 0, 31)) / 31.0)))

func maximum_experience(target_level: int = -1) -> int:
	var level_target: int = clampi(target_level if target_level > 0 else level, 1, 100)
	var cubic: float = pow(float(level_target), 3.0)
	if growth_rate == "Swift" or growth_rate == "Apex":
		return ceili(1.2 * cubic)
	return roundi(cubic)

func experience_to_next_level() -> int:
	if level >= 100:
		return 0
	return maximum_experience(level + 1) - maximum_experience(level)

func to_dictionary() -> Dictionary:
	var move_data: Array[Dictionary] = []
	for move: MoveData in moves:
		move_data.append(move.to_dictionary())
	return {
		"species_id": species_id,
		"display_name": display_name,
		"elements": Array(elements),
		"base_hp": base_hp,
		"base_attack": base_attack,
		"base_defense": base_defense,
		"base_speed": base_speed,
		"level": level,
		"experience": experience,
		"current_hp": current_hp,
		"current_energy": current_energy,
		"passive_ability": passive_ability,
		"evolution_level": evolution_level,
		"evolves_into": evolves_into,
		"growth_rate": growth_rate,
		"capture_rate": capture_rate,
		"visual_description": visual_description,
		"moves": move_data
	}

static func from_dictionary(data: Dictionary) -> MonsterData:
	var result := MonsterData.new()
	result.species_id = str(data.get("species_id", ""))
	result.display_name = str(data.get("display_name", "Unknown Creature"))
	var raw_elements: Variant = data.get("elements", [])
	if raw_elements is Array:
		for element: Variant in raw_elements:
			result.elements.append(str(element))
	result.base_hp = maxi(1, int(data.get("base_hp", 10)))
	result.base_attack = maxi(1, int(data.get("base_attack", 5)))
	result.base_defense = maxi(1, int(data.get("base_defense", 5)))
	result.base_speed = maxi(1, int(data.get("base_speed", 5)))
	result.level = clampi(int(data.get("level", 1)), 1, 100)
	result.experience = maxi(0, int(data.get("experience", 0)))
	result.current_hp = maxi(0, int(data.get("current_hp", 0)))
	result.current_energy = clampi(int(data.get("current_energy", 10)), 0, 10)
	result.passive_ability = str(data.get("passive_ability", ""))
	result.evolution_level = int(data.get("evolution_level", 0))
	result.evolves_into = str(data.get("evolves_into", ""))
	result.growth_rate = str(data.get("growth_rate", "Balanced"))
	result.capture_rate = clampf(float(data.get("capture_rate", 0.5)), 0.0, 1.0)
	result.visual_description = str(data.get("visual_description", ""))
	var raw_moves: Variant = data.get("moves", [])
	if raw_moves is Array:
		for move_value: Variant in raw_moves:
			if move_value is Dictionary:
				result.moves.append(MoveData.from_dictionary(move_value))
	return result
