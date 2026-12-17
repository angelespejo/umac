import DefaultTheme from 'vitepress/theme'
import { h }        from 'vue'

import Llmstxt from './components/Llmstxt.vue'

import './custom.css'

export default {
	extends : DefaultTheme,
	Layout() {

		return h( DefaultTheme.Layout, null, {
			'aside-outline-after' : () => h( Llmstxt ),
		} )

	},
}
