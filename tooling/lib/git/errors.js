/** A Git tooling failure with public-safe context and a stable error code. */
export class GitError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'GitError';
    this.code = code;
    Object.assign(this, details);
  }
}
