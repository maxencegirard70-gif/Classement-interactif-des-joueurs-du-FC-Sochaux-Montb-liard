
/* FCSM PLAYER SORTER
   Moteur de tri fusion avec égalités */

export async function mergeSort(players, askDuel) {
  const history = [];
  let comparisons = 0;

  async function sort(list) {
    if (list.length <= 1) return list;

    const middle = Math.floor(list.length / 2);
    const left = await sort(list.slice(0, middle));
    const right = await sort(list.slice(middle));

    return merge(left, right);
  }

  async function merge(left, right) {
    const result = [];
    let i = 0;
    let j = 0;

    while (i < left.length && j < right.length) {
      const a = left[i];
      const b = right[j];

      const choice = await askDuel(a, b);

      history.push({
        playerA: a,
        playerB: b,
        choice
      });

      comparisons++;

      if (choice === "a") {
        result.push(left[i++]);
      } else if (choice === "b") {
        result.push(right[j++]);
      } else if (choice === "tie") {
        result.push(left[i++], right[j++]);
      } else {
        throw new Error("Réponse de duel invalide");
      }
    }

    return result.concat(left.slice(i), right.slice(j));
  }

  const ranking = await sort([...players]);

  return {
    ranking,
    history,
    comparisons
  };
}

export function buildRanking(sortedPlayers, history) {
  const ties = new Set();

  history.forEach(({playerA, playerB, choice}) => {
    if (choice === "tie") {
      ties.add(
        [playerA.id, playerB.id].sort().join("|")
      );
    }
  });

  const results = [];
  let rank = 1;

  sortedPlayers.forEach((player, index) => {
    if (index > 0) {
      const previous = sortedPlayers[index - 1];
      const key = [previous.id, player.id].sort().join("|");

      if (!ties.has(key)) {
        rank = index + 1;
      }
    }

    results.push({
      rank,
      player
    });
  });

  return results;
}
