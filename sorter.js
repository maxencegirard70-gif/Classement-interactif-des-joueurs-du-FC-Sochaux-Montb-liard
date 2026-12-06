
/* FCSM PLAYER SORTER
   Moteur de tri fusion avec égalités et annulation */

export function createSession(players, savedAnswers = []) {
  let answers = [...savedAnswers];

  function pairKey(a, b) {
    return [a.id, b.id].sort().join("|");
  }

  function calculate() {
    const decisions = new Map(
      answers.map(item => [pairKey(item.a, item.b), item.choice])
    );

    function sort(list) {
      if (list.length <= 1) return { result: list };

      const middle = Math.floor(list.length / 2);
      const left = sort(list.slice(0, middle));
      if (left.pending) return left;

      const right = sort(list.slice(middle));
      if (right.pending) return right;

      const result = [];
      let i = 0;
      let j = 0;

      while (i < left.result.length && j < right.result.length) {
        const a = left.result[i];
        const b = right.result[j];
        const choice = decisions.get(pairKey(a, b));

        if (!choice) {
          return { pending: { a, b }, result: null };
        }

        if (choice === "a") {
          result.push(a);
          i++;
        } else if (choice === "b") {
          result.push(b);
          j++;
        } else if (choice === "tie") {
          result.push(a, b);
          i++;
          j++;
        }
      }

      return {
        result: result.concat(
          left.result.slice(i),
          right.result.slice(j)
        )
      };
    }

    const sorted = sort([...players]);

    if (sorted.pending) {
      return { done: false, duel: sorted.pending };
    }

    return {
      done: true,
      ranking: buildRanking(sorted.result, answers)
    };
  }

  function buildRanking(sorted, history) {
    const tiedPairs = new Set(
      history
        .filter(item => item.choice === "tie")
        .map(item => pairKey(item.a, item.b))
    );

    const results = [];
    let rank = 1;

    sorted.forEach((player, index) => {
      if (index > 0) {
        const previous = sorted[index - 1];
        if (!tiedPairs.has(pairKey(previous, player))) {
          rank = index + 1;
        }
      }

      results.push({ rank, player });
    });

    return results;
  }

  function getState() {
    return {
      ...calculate(),
      answers: [...answers],
      comparisons: answers.length,
      totalPlayers: players.length
    };
  }

  function choose(choice) {
    const state = calculate();

    if (state.done || !state.duel) {
      throw new Error("Aucun duel en attente");
    }

    if (!["a", "b", "tie"].includes(choice)) {
      throw new Error("Choix invalide");
    }

    answers.push({
      a: state.duel.a,
      b: state.duel.b,
      choice
    });

    return getState();
  }

  function undo() {
    if (!answers.length) return getState();
    answers.pop();
    return getState();
  }

  function reset() {
    answers = [];
    return getState();
  }

  return { getState, choose, undo, reset };
}
