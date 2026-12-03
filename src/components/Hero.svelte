<h1>
	<span class="sr-only">Dear Santa</span>
	<span aria-hidden="true"
		><img class="hat" src="assets/custom/hat.png" alt="" /></span
	>
	<span aria-hidden="true"
		><img src="assets/custom/dearsanta1.png" alt="" /></span
	>
</h1>
<div class="byline">
	<p class="author">
		By <a
			href="https://pudding.cool/author/russell-samora"
			target="_blank"
			rel="noreferrer noopener"
			>Russell Samora<span class="sr-only"> (opens in new tab)</span></a
		>
		and
		<a
			href="https://pudding.cool/author/shelly-tan"
			target="_blank"
			rel="noreferrer noopener"
			>Shelly Tan<span class="sr-only"> (opens in new tab)</span></a
		>
	</p>
	<p class="date">December 2026</p>
</div>

<style>
	h1 {
		line-height: 1;
		margin: 0.5rem auto 1rem auto;
		max-width: 30rem;
	}

	h1 span:nth-of-type(2) {
		display: flex;
		justify-content: center;
	}

	.byline p {
		font-family: var(--font-form);
		font-size: var(--14px);
		text-align: center;
	}
	.byline p.author {
		margin-bottom: 0.5rem;
	}
	.byline p.date {
		margin-bottom: 1.5rem;
	}

	.hat {
		display: inline-block;
		transform-origin: bottom center;
		animation: hat-rock 3.2s ease-in-out infinite;
	}
	@keyframes hat-rock {
		0%,
		100% {
			transform: rotate(-4deg) translateY(0);
		}
		25% {
			transform: rotate(0deg) translateY(-2px); /* Slight lift at the center */
		}
		50% {
			transform: rotate(5deg) translateY(0);
		}
		75% {
			transform: rotate(0deg) translateY(-2px);
		}
	}
	/* Accessibility prefs for users */
	@media (prefers-reduced-motion: reduce) {
		.hat {
			animation: none;
		}
	}

	@media screen and (min-width: 1000px) {
		h1 {
			margin-top: 3rem;
			margin-bottom: 1.5rem;
		}
		.byline p.date {
			margin-bottom: 3rem;
		}
	}
</style>
