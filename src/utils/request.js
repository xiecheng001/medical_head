import axios from 'axios'
import router from '@/router'
import { ElMessage } from 'element-plus'
import { getToken, removeToken } from './auth.js'

const request = axios.create({
    baseURL: '/api',
    timeout: 5000
})

// 不需要携带 token 的公开路径
const publicPaths = [
    '/auth/login',
    '/auth/code-login',
    '/auth/register',
    '/auth/send-code',
    '/auth/reset-password'
]

// 请求拦截器：自动附加 JWT Token
request.interceptors.request.use(config => {
    const token = getToken()
    if (token && !publicPaths.some(path => config.url?.includes(path))) {
        config.headers['Authorization'] = `Bearer ${token}`
    }
    return config
})

// 响应拦截器：统一处理返回数据
request.interceptors.response.use(
    response => {
        const res = response.data
        if (res.code !== 200) {
            // 401 未登录或 token 失效
            if (res.code === 401) {
                removeToken()
                localStorage.removeItem('userRole')
                localStorage.removeItem('userLevel')
                router.push('/login')
            }
            // 403 权限不足
            else if (res.code === 403) {
                ElMessage.warning(res.message || '权限不足')
                router.push('/403')
            } else {
                ElMessage.error(res.message || '请求失败')
            }
            return Promise.reject(new Error(res.message))
        }
        return res
    },
    error => {
        // HTTP 错误（如 500、网络错误）
        const status = error.response?.status
        if (status === 401) {
            removeToken()
            localStorage.removeItem('userRole')
            localStorage.removeItem('userLevel')
            router.push('/login')
        } else if (status === 403) {
            ElMessage.warning('权限不足，无法执行此操作')
            router.push('/403')
        } else {
            ElMessage.error(error.message || '网络错误')
        }
        return Promise.reject(error)
    }
)

export default request