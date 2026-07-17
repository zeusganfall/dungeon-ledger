/**
 * Simple Pub/Sub Event Bus for decoupling modules, systems, and views.
 */
class EventBus {
  constructor() {
    this.listeners = {};
  }

  /**
   * Subscribe to an event. Returns an unsubscribe function.
   */
  on(event, callback) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
    return () => this.off(event, callback);
  }

  /**
   * Unsubscribe from an event.
   */
  off(event, callback) {
    if (!this.listeners[event]) return;
    this.listeners[event] = this.listeners[event].filter((cb) => cb !== callback);
  }

  /**
   * Publish an event with optional data.
   */
  emit(event, data) {
    if (!this.listeners[event]) return;
    // Iterate over a copy to allow safe unsubscriptions during emits
    const targets = [...this.listeners[event]];
    targets.forEach((cb) => {
      try {
        cb(data);
      } catch (err) {
        console.error(`Error in event listener for ${event}:`, err);
      }
    });
  }
}

export const eventBus = new EventBus();
