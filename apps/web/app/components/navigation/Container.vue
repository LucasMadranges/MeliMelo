<template>
    <nav aria-label="Modules">
        <section v-for="group in visibleGroups" :key="group.label">
            <h2>{{ group.label }}</h2>

            <div class="tiles">
                <NuxtLink
                    v-for="link in group.links"
                    :key="link.path"
                    class="tile"
                    :to="link.path"
                >
                    <span
                        class="bubble"
                        :style="[`background-color: ${group.color}`]"
                    >
                        <component :is="link.icon" />
                    </span>
                    {{ link.label }}
                </NuxtLink>
            </div>
        </section>
    </nav>
</template>

<script setup lang="ts">
import { groups } from './items.type'

const me = useMe()

const visibleGroups = computed(() =>
    groups.filter(({ adminOnly }) => !adminOnly || me.value?.role === 'admin')
)
</script>

<style scoped>
nav {
    display: flex;
    flex-direction: column;
    gap: 28px;

    section {
        display: flex;
        flex-direction: column;
        gap: 12px;
    }

    .tiles {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 12px;
    }

    .tile {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;

        border-radius: var(--radius-tile);
        background-color: var(--color-card);
        color: var(--color-black);
        padding: 16px 4px;
        font-size: var(--text-note);
        font-weight: 500;
        text-align: center;
        text-decoration: none;
        transition: scale 120ms ease-out;

        &:active {
            scale: 0.97;
        }
    }

    .bubble {
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: var(--radius-round);
        width: 56px;
        height: 56px;
    }

    @media (max-width: 359px) {
        .tile {
            font-size: var(--text-caption);
        }
    }
}
</style>
