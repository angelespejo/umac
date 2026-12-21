import type { PluginSchema } from '@umac-js/utils'

export type CatalogEntry = {
	id     : string
	alias? : string
	schema : PluginSchema
}

export type Catalog = {
	name    : string
	version : string
	plugins : CatalogEntry[]
}
