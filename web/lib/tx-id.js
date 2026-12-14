// Gno RPC transports SHA-256 hashes as standard padded base64.
export function transactionID(input) {
  if (typeof input !== 'string') throw new Error('Enter a Gno transaction hash.');
  const value = input.trim();
  if (/^(?:0x)?[\da-f]{64}$/i.test(value)) {
    const hex = value.replace(/^0x/i, '').toUpperCase();
    const bytes = hex.match(/../g).map(pair => parseInt(pair, 16));
    return {hex, base64: btoa(String.fromCharCode(...bytes))};
  }
  if (/^[A-Za-z0-9+/]{43}=$/.test(value)) {
    const bytes = atob(value);
    if (bytes.length === 32 && btoa(bytes) === value) {
      const hex = Array.from(bytes, byte => byte.charCodeAt(0).toString(16).padStart(2, '0')).join('').toUpperCase();
      return {hex, base64: value};
    }
  }
  throw new Error('Enter a 32-byte Gno transaction hash in hex or base64.');
}
