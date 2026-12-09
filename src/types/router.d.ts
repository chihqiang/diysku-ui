import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    /** 路由页面标题，用于浏览器标签与页面头部展示。 */
    title?: string
    /** 是否需要登录后才能访问。 */
    requiresAuth?: boolean
    /** 是否需要管理员权限才能访问。 */
    requiresAdmin?: boolean
    /** 是否仅允许未登录的访客访问，例如登录页。 */
    guestOnly?: boolean
  }
}
