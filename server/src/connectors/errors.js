export class ConnectorError extends Error {
  constructor(message, code, retryable = false) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.retryable = retryable;
  }
}

export class AuthExpiredError extends ConnectorError {
  constructor(message = 'Authentication expired or revoked') {
    super(message, 'AUTH_EXPIRED', false);
  }
}

export class RateLimitError extends ConnectorError {
  constructor(retryAfter = 60, message = 'Rate limit exceeded') {
    super(message, 'RATE_LIMIT', true);
    this.retryAfter = Number(retryAfter) || 60;
  }
}

export class TransientError extends ConnectorError {
  constructor(message = 'Temporary upstream error') {
    super(message, 'TRANSIENT', true);
  }
}

export class PermanentError extends ConnectorError {
  constructor(message = 'Permanent request error') {
    super(message, 'PERMANENT', false);
  }
}

export class UnknownOutcomeError extends ConnectorError {
  constructor(message = 'Unknown publish outcome; manual check required') {
    super(message, 'UNKNOWN_OUTCOME', false);
  }
}
