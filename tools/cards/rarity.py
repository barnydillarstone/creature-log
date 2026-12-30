"""BlackFish rarity score. Locked by Barny on 30 December 2026.

    part(n) = 100 - 18 x log10(n + 1), never below 0
    score   = 3/4 x part(live) + 1/4 x part(all), rounded, never above 99

live: GBIF records that are human observations with a photo or video, leaving out our own.
all:  every GBIF record of the species.
100 is reserved for a species new to science, once a scientist confirms it is undescribed.

    python tools/cards/rarity.py <live> <all>
"""
import sys
from math import log10


def part(n):
    return max(0.0, 100 - 18 * log10(n + 1))


def rarity(live, total):
    return min(99, round(0.75 * part(live) + 0.25 * part(total)))


if __name__ == '__main__':
    print(rarity(int(sys.argv[1]), int(sys.argv[2])))
