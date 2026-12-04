<script>
	let { alt } = $props();
</script>

<img src="assets/custom/chimney.png" {alt} loading="lazy" decoding="async" />

<style>
	img {
		display: block;
		width: 50%;
		max-width: 320px;
		transform: translateY(10%);
	}
</style>
