import { createRouter, createWebHistory } from 'vue-router'
import { getToken, removeToken } from '@/utils/auth'
import request from '@/utils/request'

const routes = [
    {
        path: '/login',
        name: 'Login',
        component: () => import('@/views/login.vue')
    },
    {
        path: '/register',
        name: 'Register',
        component: () => import('@/views/register.vue')
    },
    {
        path: '/',
        component: () => import('@/layout/mainLayout.vue'),
        redirect: '/dashboard',
        children: [
            {
                path: 'dashboard',
                name: 'Dashboard',
                component: () => import('@/views/Dashboard.vue'),
                meta: { minLevel: 0 }   // 所有登录用户可访问
            },
            // 管理员模块
            {
                path: 'admin/users',
                name: 'AdminUsers',
                component: () => import('@/views/admin/users.vue'),
                meta: { minLevel: 6 }   // 科长及以上
            },
            {
                path: 'admin/blacklist',
                name: 'Blacklist',
                component: () => import('@/views/admin/blacklist.vue'),
                meta: { minLevel: 7 }   // 副院长及以上
            },
            {
                path: 'admin/logs',
                name: 'AdminLogs',
                component: () => import('@/views/admin/logs.vue'),
                meta: { minLevel: 8 }
            },
            // 医生模块
            {
                path: 'doctor',
                name: 'DoctorDashboard',
                component: () => import('@/views/doctor/dashboard.vue'),
                meta: { minLevel: 3 }   // 医生及以上
            },
            // 患者模块
            {
                path: 'patient/doctors',
                name: 'PatientDoctors',
                component: () => import('@/views/patient/Doctors.vue'),
                meta: { minLevel: 1 }   // 患者及以上
            },
            {
                path: 'patient/book/:doctorId',
                name: 'PatientBooking',
                component: () => import('@/views/patient/Booking.vue'),
                meta: { minLevel: 1 }
            },
            {
                path: 'patient/appointments',
                name: 'PatientAppointments',
                component: () => import('@/views/patient/Appointments.vue'),
                meta: { minLevel: 1 }
            },
            // 403 页面
            {
                path: '403',
                name: 'Forbidden',
                component: () => import('@/views/403.vue'),
                meta: { minLevel: 0 }
            }
        ]
    }
]

const router = createRouter({
    history: createWebHistory(),
    routes
})

// 路由守卫：根据用户级别（userLevel）进行权限判断
router.beforeEach(async (to, from, next) => {
    const token = getToken()
    if (to.path === '/login' || to.path === '/register') {
        next()
        return
    }
    if (!token) {
        next('/login')
        return
    }

    // 从缓存获取 userLevel，没有则请求后端
    let userLevel = parseInt(localStorage.getItem('userLevel') || '')
    if (isNaN(userLevel)) {
        try {
            const res = await request.get('/auth/me')
            userLevel = res.data.level
            localStorage.setItem('userLevel', userLevel)
            // 同时缓存角色（如果仍需要）
            localStorage.setItem('userRole', res.data.role)
        } catch {
            // 获取失败，清除 token 并跳转登录
            removeToken()
            localStorage.removeItem('userLevel')
            localStorage.removeItem('userRole')
            next('/login')
            return
        }
    }

    const requiredLevel = to.meta.minLevel || 0
    if (userLevel < requiredLevel) {
        next('/403')
    } else {
        next()
    }
})

export default router