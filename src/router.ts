import { createRouter, createWebHistory } from 'vue-router'
import MapView from './views/MapView.vue'
import ProfileView from './views/ProfileView.vue'

const routes = [
  { path: '/', component: MapView },
  { path: '/profile', component: ProfileView }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router