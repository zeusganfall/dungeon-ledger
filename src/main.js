/**
 * Application Entry Point. Bootstraps the GameEngine, UIManager, and initializes the application.
 */

import { gameEngine } from "./core/GameEngine.js";
import { UIManager } from "./ui/UIManager.js";

// Initialize the central UI Manager with the Game Engine
const uiManager = new UIManager(gameEngine);

// Boot the application by triggering the initial title screen render
gameEngine.emitStateChange();
