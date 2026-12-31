#!/bin/sh
# Assemble la scène 3D : sh src/build.sh (three et esbuild viennent de ~/ardane-tools/film/node_modules)
N="$HOME/ardane-tools/film/node_modules"; cd "$(dirname "$0")/.."
NODE_PATH="$N" "$N/.bin/esbuild" src/scene.js --bundle --minify --format=iife --target=es2020 --legal-comments=eof --outfile=scene.js
python src/fr.py
