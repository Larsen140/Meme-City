@echo off
cd /d "%~dp0"
title Mitspiel-Overlay
node tools/overlay-server.mjs
