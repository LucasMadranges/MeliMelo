<template>
    <fieldset>
        <legend>{{ label }}</legend>

        <div class="choices" :class="{ fill }">
            <label v-for="option in options" :key="option.value">
                <input
                    v-model="selected"
                    type="radio"
                    :name="name"
                    :value="option.value"
                    required
                />
                <span>{{ option.label }}</span>
            </label>
        </div>
    </fieldset>
</template>

<script setup lang="ts" generic="T extends string | number">
defineProps<{
    label: string
    options: { value: T; label: string }[]
    fill?: boolean
}>()

const selected = defineModel<T | null>({ required: true })
const name = useId()
</script>

<style scoped>
fieldset {
    border: none;
    min-width: 0;

    legend {
        margin-bottom: 8px;
        font-size: var(--text-note);
        font-weight: 500;
    }

    .choices {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;

        &.fill label {
            flex: 1;
        }
    }

    label {
        position: relative;
        cursor: pointer;
    }

    input {
        position: absolute;
        inset: 0;
        opacity: 0;
        cursor: pointer;
    }

    span {
        display: flex;
        align-items: center;
        justify-content: center;

        border-radius: var(--radius-round);
        background-color: var(--color-card);
        padding: 8px 16px;
        min-height: 44px;
        font-size: var(--text-note);
        font-weight: 500;
        overflow-wrap: anywhere;
    }

    input:checked + span {
        background-color: var(--color-black);
        color: white;
    }

    input:focus-visible + span {
        outline: 2px solid var(--color-lagoon);
        outline-offset: 2px;
    }
}
</style>
