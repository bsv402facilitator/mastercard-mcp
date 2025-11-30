export function isValidBSVAddress(address: string, network: 'mainnet' | 'testnet' = 'mainnet'): boolean {
  try {
    // Validar formato base58 para BSV addresses
    // Mainnet addresses empiezan con 1, testnet con m o n
    const base58Regex = network === 'mainnet'
      ? /^1[a-km-zA-HJ-NP-Z1-9]{25,34}$/
      : /^[mn1][a-km-zA-HJ-NP-Z1-9]{25,34}$/;

    if (!base58Regex.test(address)) {
      return false;
    }

    // Validación adicional: verificar longitud
    if (address.length < 26 || address.length > 35) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

export function validateBSVDestination(merchantId: string | undefined, network: 'mainnet' | 'testnet'): string {
  if (!merchantId || merchantId.trim() === '') {
    throw new Error('merchantId is required and must contain a valid BSV address');
  }

  const address = merchantId.trim();

  if (!isValidBSVAddress(address, network)) {
    throw new Error(`Invalid BSV destination address in merchantId: ${address}`);
  }

  return address;
}
