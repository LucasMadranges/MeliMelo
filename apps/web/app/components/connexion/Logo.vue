<template>
    <svg viewBox="0 0 1254 878" role="img" aria-label="Méli Mélo">
        <g transform="translate(115 -258)">
            <g class="amber">
                <g transform="translate(-34 0)">
                    <path
                        fill="#DA983D"
                        d="M150 790 L232 640 C216 604 208 564 208 522 C208 510 209 498 211 488 C224 386 297 318 376 318 C462 318 520 388 512 486 C570 560 558 700 470 760 C384 818 260 804 150 790Z"
                    />
                    <path
                        d="M346 440 Q384 472 422 440"
                        fill="none"
                        stroke="#FBF7EF"
                        stroke-width="24"
                        stroke-linecap="round"
                    />
                    <path fill="#1F1A14" d="M492 440 L544 478 L500 512Z" />
                </g>
            </g>
            <g class="lagoon">
                <g transform="translate(1058 0) scale(-1 1)">
                    <path
                        fill="#1F5C57"
                        d="M150 790 L232 640 C216 604 208 564 208 522 C208 510 209 498 211 488 C224 386 297 318 376 318 C462 318 520 388 512 486 C570 560 558 700 470 760 C384 818 260 804 150 790Z"
                    />
                    <path
                        d="M346 440 Q384 472 422 440"
                        fill="none"
                        stroke="#FBF7EF"
                        stroke-width="24"
                        stroke-linecap="round"
                    />
                    <path fill="#1F1A14" d="M492 440 L544 478 L500 512Z" />
                </g>
            </g>
        </g>
        <g transform="translate(68.0 604.0) scale(1.0)">
            <g
                fill="none"
                stroke-width="20"
                stroke-linecap="round"
                stroke-linejoin="round"
            >
                <path
                    d="M 4 176 C 4 200 34 204 40 166 L 56 62 C 64 14 96 18 104 60 L 122 138 C 126 156 136 156 142 138 L 166 60 C 178 16 210 18 212 66 L 214 158 C 216 204 246 204 268 180 C 292 170 340 152 338 122 C 336 92 284 98 282 150 C 280 208 336 212 364 180 C 396 152 436 82 426 36 C 416 0 382 30 384 108 L 386 158 C 388 208 422 208 444 180 C 462 162 474 138 476 108 L 476 160 C 476 204 498 208 518 188 M 566 176 C 566 200 596 204 602 166 L 618 62 C 626 14 658 18 666 60 L 684 138 C 688 156 698 156 704 138 L 728 60 C 740 16 772 18 774 66 L 776 158 C 778 204 808 204 830 180 C 854 170 902 152 900 122 C 898 92 846 98 844 150 C 842 208 898 212 926 180 C 958 152 998 82 988 36 C 978 0 944 30 946 108 L 948 158 C 950 208 984 208 1006 180 C 1014 150 1026 108 1060 108 C 1100 108 1098 200 1056 200 C 1018 200 1018 118 1060 108 C 1078 104 1088 134 1118 122 "
                    stroke="#1F1A14"
                />
                <path d="M306 74 L334 48" stroke="#DA983D" />
                <path d="M479 62 h0.1" stroke="#1F5C57" stroke-width="28" />
                <path d="M868 74 L896 48" stroke="#DA983D" />
            </g>
        </g>
    </svg>
</template>

<style scoped>
svg {
    display: block;

    .amber {
        animation: meet-from-left 600ms ease-out;
    }

    .lagoon {
        animation: meet-from-right 600ms ease-out;
    }
}

@keyframes meet-from-left {
    from {
        transform: translateX(-90px);
    }
}

@keyframes meet-from-right {
    from {
        transform: translateX(90px);
    }
}
</style>
