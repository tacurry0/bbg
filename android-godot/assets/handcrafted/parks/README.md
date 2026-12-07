# Handcrafted parks

Handcrafted GLB/JSON pairs override generated pairs only when both are available and the metadata validates. The high-quality unsuffixed GLB is required; low and medium are optional, falling back to high. Standard Park is appended at index 44 and is hidden until its pair is installed. Existing IDs and indexes are unchanged.

## Install the supplied NIGHTBALL Stadium Kit

Copy the original files from the kit's export folder into this directory:
- standard_park.glb
- standard_park_medium.glb
- standard_park_low.glb
- standard_park.json

SHA-256 (original kit bytes):
- standard_park.glb: 1740c8ecee53d0ca1bd5abbf55f4043bb7a26cd4825b2dfd8ba4e4e0bb2d831c
- standard_park_medium.glb: 27392e531a75ca408eb76feab2255192d3ba8a6de007151cab1606dda95acc5b
- standard_park_low.glb: 372390beb3895872764d660e5b0a8efb97210f111d0ddd33da8fc68494afeab0
- standard_park.json: e297e47ef1221c389620a4abebc5e806dd0e435749f261d65819fc08268f8773

Keep Blender source and generation scripts outside the APK. Include the kit's ASSET_LICENSES.md and notices/ alongside source assets for provenance. Run Godot 4.6 editor import, then `godot --headless --path android-godot --script res://tests/handcrafted_park_test.gd`. This test intentionally fails until the exact files are installed and imported. Then run engine/UI/roster regressions and normal 3/9-inning matches. Do not publish an APK before those checks pass.

The existing match preview renders the actual selected model on demand; no static preview asset is required. Special-home selection remains unchanged. No rules, simulation, or roster/save format changes.
