extends Resource
class_name MoveData

@export var move_name: String = ""
@export_enum("Fire", "Water", "Cyber", "Earth", "Shadow-Dragon", "Solar-Phoenix") var element: String = "Fire"
@export_range(0, 200, 1) var power: int = 0
@export_range(1, 100, 1) var accuracy: int = 100
@export_range(0, 10, 1) var energy_cost: int = 0
@export var status_effect: String = "none"

func to_dictionary() -> Dictionary:
	return {
		"move_name": move_name,
		"element": element,
		"power": power,
		"accuracy": accuracy,
		"energy_cost": energy_cost,
		"status_effect": status_effect
	}

static func from_dictionary(data: Dictionary) -> MoveData:
	var result := MoveData.new()
	result.move_name = str(data.get("move_name", "Unnamed Move"))
	result.element = str(data.get("element", "Fire"))
	result.power = int(data.get("power", 0))
	result.accuracy = clampi(int(data.get("accuracy", 100)), 1, 100)
	result.energy_cost = maxi(0, int(data.get("energy_cost", 0)))
	result.status_effect = str(data.get("status_effect", "none"))
	return result
