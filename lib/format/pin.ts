export const formatPin = (pin: string): string => (pin.length > 3 ? `${pin.slice(0, 3)} ${pin.slice(3)}` : pin);
