<script setup>
import { useLLMsRouteData } from "vitepress-plugin-llmstxt/client";
import { useData, useRoute } from "vitepress/client";
import { ref, watch } from "vue";

const data = useData();
const route = useRoute();
const llmsPath = ref();
const findRoute = (current) => {
	const routeData = useLLMsRouteData(current, data);
	if (routeData?.path) return routeData;

	const path = current.path.endsWith("/")
		? current.path.slice(0, -1)
		: current.path;
	const pageData = data.theme.value?.llmstxt?.pageData ?? [];
	const match = pageData.find((item) => {
		if (item.url === path) return true;
		try {
			return new URL(item.url).pathname.replace(/\/$/, "") === path;
		} catch {
			return false;
		}
	});

	return match;
};

const update = (current) => {
	llmsPath.value = findRoute(current)?.path;
};

watch(
	() => route.path,
	() => update(route),
	{ immediate: true },
);
</script>

<template>
	<div v-if="llmsPath" class="llmstxt-section">
		<p class="llmstxt-title">LLM Resources</p>
		<ul class="llmstxt-links">
			<li>
				<a href="/llms.txt" target="_blank" class="VPLink link">
					llms.txt
				</a>
			</li>
			<li>
				<a href="/llms-full.txt" target="_blank" class="VPLink link">
					llms-full.txt
				</a>
			</li>
			<li>
				<a :href="llmsPath" target="_blank" class="VPLink link">
					Markdown for LLMs
				</a>
			</li>
		</ul>
	</div>
</template>

<style scoped>
.llmstxt-section {
	margin-top: 20px;
	padding: 14px 16px;
	background-color: var(--vp-c-bg-soft);
	border: 1px solid var(--vp-c-divider);
	border-left: 3px solid var(--vp-c-brand-1);
	border-radius: var(--pp-radius);
	backdrop-filter: blur(40px);
	-webkit-backdrop-filter: blur(40px);
}

.llmstxt-title {
	margin: 0 0 8px;
	font-size: 13px;
	font-weight: 700;
	color: var(--vp-c-text-1);
}

.llmstxt-links {
	display: flex;
	flex-direction: column;
	gap: 4px;
	margin: 0;
	padding: 0;
	list-style: none;
}

.llmstxt-links a {
	font-size: 12px;
	color: var(--vp-c-text-2);
	transition: color 0.25s ease;
}

.llmstxt-links a:hover {
	color: var(--vp-c-brand-1);
}
</style>
