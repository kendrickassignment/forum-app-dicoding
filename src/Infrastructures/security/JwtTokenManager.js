import AuthenticationTokenManager from '../../Applications/security/AuthenticationTokenManager.js';
import config from '../../Commons/config.js';
import InvariantError from '../../Commons/exceptions/InvariantError.js';
import AuthenticationError from '../../Commons/exceptions/AuthenticationError.js';

class JwtTokenManager extends AuthenticationTokenManager {
  constructor(jwt) { super(); this._jwt = jwt; }
  async createAccessToken(payload) { return this._jwt.sign(payload, config.auth.accessTokenKey, { expiresIn: config.auth.accessTokenAge }); }
  async createRefreshToken(payload) { return this._jwt.sign(payload, config.auth.refreshTokenKey); }
  async verifyRefreshToken(token) {
    try { this._jwt.verify(token, config.auth.refreshTokenKey); }
    catch { throw new InvariantError('refresh token tidak valid'); }
  }
  async verifyAccessToken(token) {
    try { return this._jwt.verify(token, config.auth.accessTokenKey); }
    catch { throw new AuthenticationError('access token tidak valid'); }
  }
  async decodePayload(token) { return this._jwt.decode(token); }
}
export default JwtTokenManager;