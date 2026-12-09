/** An actionable filesystem or configuration failure. */
export class FilesystemError extends Error {
  /**
   * @param {string} code Stable application error code.
   * @param {string} message Local debugging context.
   * @param {Error=} cause Underlying failure, when available.
   */
  constructor(code, message, cause) {
    super(message, {cause});
    this.name = 'FilesystemError';
    this.code = code;
  }
}
