import { PLATFORM_LIMITS, validatePlatformPost } from './limits.js';

export class BaseConnector {
  constructor(platform) {
    this.platform = platform;
  }

  limits() {
    return PLATFORM_LIMITS[this.platform] || null;
  }

  async getAuthUrl(_state, _opts = {}) {
    throw new Error(`${this.platform}: getAuthUrl not implemented`);
  }

  async handleCallback(_params) {
    throw new Error(`${this.platform}: handleCallback not implemented`);
  }

  validate(post) {
    return validatePlatformPost({ platform: this.platform, ...post });
  }

  async publish(_account, _post) {
    throw new Error(`${this.platform}: publish not implemented`);
  }

  async fetchMetrics(_account, _externalId) {
    throw new Error(`${this.platform}: fetchMetrics not implemented`);
  }

  async fetchComments(_account, _externalId) {
    throw new Error(`${this.platform}: fetchComments not implemented`);
  }

  async reply(_account, _externalId, _commentId, _text) {
    throw new Error(`${this.platform}: reply not implemented`);
  }
}
