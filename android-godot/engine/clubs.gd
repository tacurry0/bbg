extends RefCounted
# Original fictional clubs for the native edition, not licensed real-team kits.
const CLUBS := [
	["NIGHT OWLS","OWL","N","#2765a6","#f4f1e7","#9ddcff","plain"],
	["RED FOXES","FOX","F","#bd3e56","#f4f1e7","#f5c875","plain"],
	["GREEN FALCONS","FAL","G","#185348","#e8efca","#e5bf58","stripe"],
	["OCEAN MARINERS","MAR","M","#176b82","#e3f3f5","#72dce6","stripe"],
	["GOLDEN WOLVES","WOL","W","#a47724","#fff2d2","#e5b14a","plain"],
	["VIOLET COMETS","COM","C","#64449c","#eee8fa","#d1a8ff","stripe"]
]
static func valid(id: int) -> bool:
	return id >= 0 and id < CLUBS.size()

static func kit(id: int, home: bool) -> Dictionary:
	var row: Array = CLUBS[clampi(id,0,CLUBS.size()-1)]
	return {"name":row[0],"short":row[1],"mark":row[2],"cap":Color(row[3]),"shirt":Color(row[4]) if home else Color(row[3]),"pants":Color("#f4f1e7") if home else Color("#dfdfdf"),"trim":Color(row[5]),"pattern":row[6],"letters":Color(row[3]) if home else Color.WHITE}
