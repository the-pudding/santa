<script>
	import { getContext } from "svelte";
	import CMS from "$components/helpers/CMS.svelte";
	import Intro from "$components/Intro.svelte";
	import TextView from "$components/TextView.svelte";
	import Footer from "$components/Footer.svelte";

	const copy = getContext("copy");
	const { body } = copy;
	const content = body.find((d) => d.section === "story")?.content;
	const introContent = body.find((d) => d.section === "intro")?.content;
	// const data = getContext("data");
</script>

<section id="intro">
	<Intro content={introContent} />
</section>
<section id="story">
	<TextView {content} />
</section>

<svelte:boundary onerror={(e) => console.error(e)}>
	<!-- <Footer recirc={true} /> -->
</svelte:boundary>
