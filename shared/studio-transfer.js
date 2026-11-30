export const studioTransferFormat = 'loknite-studio-transfer';
export const studioTransferVersion = 1;

export function transferMatchesVault(transfer, vault) {
  return transfer?.format === studioTransferFormat && transfer.version === studioTransferVersion &&
    typeof vault?.vaultId === 'string' && transfer.vaultId === vault.vaultId &&
    transfer.transactionId === vault.transactionId && transfer.revision === vault.revision;
}
