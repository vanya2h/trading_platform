import { type RouteConfig, index, route } from '@react-router/dev/routes'

export default [
  index('routes/home.tsx'),
  route('trades/new', 'routes/trades.new.tsx'),
  route('trades/:id/close', 'routes/trades.$id.close.tsx'),
  route('trades/:id/edit', 'routes/trades.$id.edit.tsx'),
  route('settings', 'routes/settings.tsx'),
] satisfies RouteConfig
