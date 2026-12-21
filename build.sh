node_modules/.bin/esbuild scene.js --bundle --minify --outfile=docs/night.js
echo '/* Poly Haven CC0 assets: street_lamp_01, snowy_forest, fir_tree_01, fir_sapling_medium, pine_sapling_medium, pine_tree_01, snow_02, asphalt_02, asphalt_snow, leather_white. Adapted WebXR Input Profiles generic-hand. Three.js.' >>docs/night.js
cat assets/license node_modules/three/LICENSE >>docs/night.js
echo '*/' >>docs/night.js
python3 pack.py
