export type UserStatus = 'NORMAL' | 'DISABLED' | 'DELETED'
export type GoodsStatus = 'DRAFT' | 'ON' | 'OFF' | 'DELETED'
export type OrderStatus = 'CREATED' | 'CANCELLED'
export type AdminStatus = 'NORMAL' | 'DISABLED' | 'DELETED'

export interface AppConfig {
  port: number
  databaseUrl: string
  jwtSecret: string
  corsOrigin: string
  uploadDir: string
  wxAppId: string
  wxAppSecret: string
}

export interface CategoryInput {
  parentId: number | null
  name: string
  level: 1 | 2
  sort: number
  pic: string | null
  status: 'ON' | 'OFF'
}

export interface PropertyInput {
  name: string
  sort: number
  values: Array<{ name: string; sort: number }>
}

export interface GoodsInput {
  categoryId: number
  name: string
  characteristic: string | null
  pic: string | null
  picsJson: string
  price: number
  originalPrice: number | null
  stock: number
  status: GoodsStatus
  extJson: string | null
  properties: PropertyInput[]
}

export interface Address {
  name: string
  phone: string
  province: string
  city: string
  district: string
  detail: string
}
