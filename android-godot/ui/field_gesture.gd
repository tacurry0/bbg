extends RefCounted
## One pointer owns field aim. Cancelled/stale releases never perform actions.
const NONE: int = -1
const MOUSE: int = -2
var pointer: int = NONE

func begin(id: int) -> bool:
	if pointer != NONE:
		return false
	pointer = id
	return true

func owns(id: int) -> bool:
	return pointer != NONE and pointer == id

func release(id: int, valid: bool) -> bool:
	if not owns(id):
		return false
	pointer = NONE
	return valid

func cancel() -> void:
	pointer = NONE
