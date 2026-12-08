"""Writes content/llm/corpus.txt: the small story corpus the LLM module's teaching model learns from.

Every sentence is written here, by Learners Room, from a handful of simple patterns, so a student can read the whole
training set in a minute and check what the model could and could not have learned. The patterns are chosen so the
lessons have something visible to show:
  * "the dog found its bone": to guess the last word the model must look back at the animal, which is what
    attention does;
  * "the sky is blue": a fact the model can only learn by memorising it from the text;
  * counting: "one two three four" teaches that order matters;
  * eating, sleeping and moving sentences: words used the same way end up with similar embeddings.
Run:  python tools/llm/make_corpus.py   (same output every time)"""
import random
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / "content" / "llm" / "corpus.txt"

ANIMALS = {"cat": "toy", "dog": "bone", "bird": "nest", "fox": "den", "bee": "hive"}
PEOPLE = ["anna", "ben", "maya", "leo"]
FOODS = ["apple", "cake", "soup", "bread", "egg"]
FOOD_ADJ = ["warm", "sweet", "fresh", "big"]
PLACES = ["park", "garden", "house", "river"]
MOVES = ["ran", "walked", "slept", "played"]
FACTS = [("sky", "blue"), ("grass", "green"), ("sun", "yellow"), ("snow", "white"), ("night", "dark"), ("sea", "blue")]
NUMBERS = ["one", "two", "three", "four", "five", "six"]


def sentences(rng: random.Random) -> list[str]:
    out = []
    # the animal finds its own thing: the last word depends on a word three places back
    for a, thing in ANIMALS.items():
        for verb in ("found", "lost", "loved"):
            out.append(f"the {a} {verb} its {thing} .")
    # animals and people move about in places
    for a in ANIMALS:
        for m in MOVES:
            out.append(f"the {a} {m} in the {rng.choice(PLACES)} .")
    for p in PEOPLE:
        for m in MOVES:
            out.append(f"{p} {m} in the {rng.choice(PLACES)} .")
    # people eat food
    for p in PEOPLE:
        for f in FOODS:
            out.append(f"{p} ate the {rng.choice(FOOD_ADJ)} {f} .")
    # facts about colours, each stated a few times like facts on the web
    for thing, colour in FACTS:
        for _ in range(4):
            out.append(f"the {thing} is {colour} .")
    # counting, starting from different places
    for start in range(len(NUMBERS) - 2):
        n = rng.randint(3, len(NUMBERS) - start)
        out.append(" ".join(NUMBERS[start:start + n]) + " .")
    for _ in range(4):
        out.append(" ".join(NUMBERS) + " .")
    # people and animals together
    for p in PEOPLE:
        a = rng.choice(list(ANIMALS))
        out.append(f"{p} saw the {a} in the {rng.choice(PLACES)} .")
        out.append(f"{p} fed the {rng.choice(list(ANIMALS))} .")
    rng.shuffle(out)
    return out


def main() -> None:
    text = "\n".join(sentences(random.Random(7))) + "\n"
    OUT.write_text(text)
    print(f"wrote {OUT.relative_to(OUT.parents[2])}: {text.count(chr(10))} sentences, {len(set(text.split()))} distinct words")


if __name__ == "__main__":
    main()
