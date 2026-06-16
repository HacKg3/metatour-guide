declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}
declare module 'vuex' {
  export * from 'vuex/types/index.d.ts'
  import { Store } from 'vuex/types/index.d.ts'
  export default Store
}
declare module 'vue-router' {
  export * from 'vue-router/dist/vue-router.d.ts'
  import { Router, RouterOptions } from 'vue-router/dist/vue-router.d.ts'
  export function createRouter(options: RouterOptions): Router
  export function createWebHistory(base?: string): any
}