const TOKEN_KEY = 'token'
const ROLE_KEY = 'userRole'
const LEVEL_KEY = 'userLevel'

export function getToken() {
    return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
    localStorage.setItem(TOKEN_KEY, token)
}

export function removeToken() {
    localStorage.removeItem(TOKEN_KEY)
}

export function getUserRole() {
    return localStorage.getItem(ROLE_KEY)
}

export function setUserRole(role) {
    localStorage.setItem(ROLE_KEY, role)
}

export function getUserLevel() {
    const level = localStorage.getItem(LEVEL_KEY)
    return level ? parseInt(level, 10) : 0
}

export function setUserLevel(level) {
    localStorage.setItem(LEVEL_KEY, level)
}

/**
 * 登录成功后调用，保存完整认证信息
 * @param {string} token  JWT Token
 * @param {string} role   身份角色
 * @param {number} level  权限级别
 */
export function setUserAuth(token, role, level) {
    setToken(token)
    setUserRole(role)
    setUserLevel(level)
}

/**
 * 退出登录时调用，清除所有认证信息
 */
export function clearUserAuth() {
    removeToken()
    localStorage.removeItem(ROLE_KEY)
    localStorage.removeItem(LEVEL_KEY)
}