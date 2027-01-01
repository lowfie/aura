type Listener<T> = (value: T) => void;

export interface Signal<T = void> {
  on(listener: Listener<T>): void;
  emit(value: T): void;
}

/** A minimal event: modules announce changes with it instead of calling the screens directly. */
export function createSignal<T = void>(): Signal<T> {
  const listeners: Listener<T>[] = [];
  return {
    on: (listener) => void listeners.push(listener),
    emit: (value) => listeners.forEach((listener) => listener(value)),
  };
}
