/** Only a real user click may ask the extension to send (D-082, D-154). */
export const isTrustedClick = (event: { isTrusted: boolean }) => event.isTrusted;
