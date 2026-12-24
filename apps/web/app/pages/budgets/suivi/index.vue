<template>
    <div class="budget">
        <h1>Octobre</h1>

        <span>Montant restant ce mois-ci :</span>

        <div class="montant">
            <span class="montant-number">2418 </span>
            €
        </div>

        <span class="montant-prevision-text"
            >Montant restant en prévision :</span
        >

        <div class="montant-prevision">
            <span class="montant-number-prevision">2418 </span>
            €
        </div>

        <div>Graphique</div>

        <div
            v-for="pochette in pochettes"
            :key="pochette.label"
            class="pochettes"
        >
            <div class="pochette">
                <div class="pochette-title">
                    <span class="label">{{ pochette.label }}</span>
                    -
                    <div class="pochette-percentage">
                        <span>{{ pochette.percentage }}</span>
                        <span class="percentage">%</span>
                    </div>
                </div>

                <div class="progress-bar">
                    <span
                        :style="[
                            `width: ${pochette.percentage}%; background-color: ${pochette.color}`,
                        ]"
                    ></span>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { pochettes } from './pochettes.type'
</script>

<style scoped>
.budget {
    display: flex;
    flex-direction: column;
    gap: 12px;

    .montant {
        display: flex;
        align-items: center;
        gap: 4px;

        .montant-number {
            font-size: 36px;
            font-weight: 500;
        }
    }

    .montant-prevision-text {
        font-size: 14px;
    }

    .montant-prevision {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 14px;

        .montant-number-prevision {
            font-size: 20px;
            font-weight: 500;
        }
    }

    .pochettes {
        .pochette {
            display: flex;
            flex-direction: column;
            gap: 8px;

            border: 1px solid var(--color-border);
            border-radius: 12px;
            padding: 12px;

            .pochette-title {
                display: flex;
                align-items: center;
                gap: 8px;

                .label {
                    font-size: var(--text-primary-subtitle);
                    font-weight: 500;
                }

                .pochette-percentage {
                    display: flex;
                    align-items: center;
                    gap: 4px;

                    .percentage {
                        font-size: var(--text-caption);
                    }
                }
            }

            .progress-bar {
                background-color: var(--color-gray);
                border-radius: 100px;
                width: 100%;
                height: 6px;

                span {
                    display: block;
                    border-radius: 100px;
                    height: 100%;
                }
            }
        }
    }
}
</style>
