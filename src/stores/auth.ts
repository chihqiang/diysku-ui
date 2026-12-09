/** 用户认证状态仓库。 */
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import type { AuthSession, LoginInput, RegisterInput, User } from '@/types'
import { UserRole } from '@/types'
import * as authService from '@/services/auth.service'

export const useAuthStore = defineStore(
  'auth',
  () => {
    const session = ref<AuthSession | null>(null)
    const loading = ref(false)
    const user = computed<User | null>(() => session.value?.user ?? null)
    const isAuthenticated = computed(() => Boolean(session.value))
    const isAdmin = computed(() => session.value?.user.role === UserRole.Admin)
    const initials = computed(() => {
      if (!session.value) return ''
      return session.value.user.name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    })

    /**
     * 使用账号密码登录。
     */
    async function login(input: LoginInput): Promise<void> {
      loading.value = true
      try {
        session.value = await authService.login(input)
      } finally {
        loading.value = false
      }
    }

    /**
     * 注册新用户账号。
     */
    async function register(input: RegisterInput): Promise<void> {
      loading.value = true
      try {
        session.value = await authService.register(input)
      } finally {
        loading.value = false
      }
    }

    /**
     * 更新当前用户的个人资料。
     */
    async function updateProfile(
      patch: Partial<Pick<User, 'name' | 'phone' | 'defaultAddress'>>,
    ): Promise<void> {
      if (!session.value) return
      const updated = await authService.updateProfile(session.value.user.id, patch)
      session.value = { ...session.value, user: updated }
    }

    /**
     * 退出当前登录账号。
     */
    function logout(): void {
      session.value = null
    }

    return {
      session,
      user,
      loading,
      isAuthenticated,
      isAdmin,
      initials,
      login,
      register,
      updateProfile,
      logout,
    }
  },
  {
    persist: {
      key: 'diysku:auth',
      pick: ['session'],
    },
  },
)
