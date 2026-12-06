
/* FCSM PLAYER SORTER
   Tri fusion stable avec égalités indirectement départageables */

export function createSession(players, savedAnswers = []) {
  let answers = [...savedAnswers];

  function pairKey(a, b) {
    return [a.id, b.id].sort().join("|");
  }

  function calculate() {
    const decisions = new Map(
      answers.map(item => [
        pairKey(item.a, item.b),
        item.choice
      ])
    );

    function sort(list) {
      if (list.length <= 1) {
        return { result: list };
      }

      const middle = Math.floor(list.length / 2);
      const left = sort(list.slice(0, middle));

      if (left.pending) return left;

      const right = sort(list.slice(middle));

      if (right.pending) return right;

      return merge(left.result, right.result);
    }

    function merge(left, right) {
      const result = [];
      let i = 0;
      let j = 0;

      while (i < left.length && j < right.length) {
        const a = left[i];
        const b = right[j];

        const choice = decisions.get(pairKey(a, b));

        if (!choice) {
          return {
            pending: { a, b },
            result: null
          };
        }

        if (choice === "a") {
          result.push(a);
          i++;
        } else if (choice === "b") {
          result.push(b);
          j++;
        } else if (choice === "tie") {
          // Égalité : on conserve l'ordre initial.
          // L'autre joueur sera comparé aux suivants.
          result.push(a);
          i++;
        } else {
          throw new Error("Réponse de duel invalide");
        }
      }

      return {
        result: result.concat(
          left.slice(i),
          right.slice(j)
        )
      };
    }

    const sorted = sort([...players]);

    if (sorted.pending) {
      return {
        done: false,
        duel: sorted.pending
      };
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

    const ranking = [];
    let rank = 1;

    sorted.forEach((player, index) => {
      if (index > 0) {
        const previous = sorted[index - 1];
        const key = pairKey(previous, player);

        // Une égalité est conservée si les joueurs
        // restent côte à côte dans le classement.
        if (!tiedPairs.has(key)) {
          rank = index + 1;
        }
      }

      ranking.push({
        rank,
        player
      });
    });

    return ranking;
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
    if (answers.length > 0) {
      answers.pop();
    }

    return getState();
  }

  function reset() {
    answers = [];
    return getState();
  }

  return {
    getState,
    choose,
    undo,
    reset
  };
}
