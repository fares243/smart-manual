import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authApi } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(true)

  // Restore session from localStorage, then validate with /auth/me
  const initAuth = useCallback(async () => {
    const storedToken = authApi.getToken()
    const storedUser = authApi.getUser()

    if (storedToken && storedUser) {
      setToken(storedToken)
      setUser(storedUser)
      try {
        // Validate token with backend
        const freshUser = await authApi.me()
        setUser(freshUser)
        authApi.saveSession(storedToken, freshUser)
      } catch (e) {
        // Token invalid/expired
        authApi.clearSession()
        setUser(null)
        setToken(null)
      }
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    initAuth()
  }, [initAuth])

  const login = async (email, password) => {
    const { token, user } = await authApi.login(email, password)
    authApi.saveSession(token, user)
    setToken(token)
    setUser(user)
    return user
  }

  const register = async (name, email, password) => {
    const { token, user } = await authApi.register(name, email, password)
    authApi.saveSession(token, user)
    setToken(token)
    setUser(user)
    return user
  }

  const logout = () => {
    authApi.clearSession()
    setToken(null)
    setUser(null)
  }

  const value = {
    user,
    token,
    loading,
    login,
    register,
    logout,
    isAuthenticated: !!token,
    isManager: user?.role === 'manager',
    isEmployee: user?.role === 'employee',
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}