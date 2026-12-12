import { problem } from "./model.js";
export function demo(fixed = false) {
  return problem.parse({
    title: "Maximum Pair Sum",
    statement: fixed
      ? "Given an array A of N integers, find the maximum sum of two elements at distinct indices i and j (1 <= i < j <= N). Equal values are allowed."
      : "Given an array of N integers, find the maximum sum of two elements in the array.",
    input:
      "The first line contains an integer N.\nThe second line contains N space-separated integers." +
      (fixed ? " These are A[1], A[2], ..., A[N] in order." : ""),
    output: "Print the maximum possible sum of two elements.",
    constraints:
      (fixed ? "2" : "1") +
      " <= N <= 200000\n-1000000000 <= A[i] <= 1000000000",
    time: "1",
    memory: "256",
    rating: fixed ? "900" : "1800",
    tags: "Arrays, implementation",
    algorithm: fixed
      ? "Track the two largest elements at distinct indices in a single pass."
      : "Use two nested loops to check every pair of distinct indices.",
    complexity: fixed ? "O(N)" : "O(N²)",
    space: "O(1) auxiliary space",
    n: "200000",
    language: "C++",
    code:
      "#include <iostream>\n#include <algorithm>\n#include <climits>\nusing namespace std;\nint main() {\n  int n; cin >> n;\n" +
      (fixed
        ? `  long long a = LLONG_MIN, b = LLONG_MIN;
  while(n--) {
    long long x; cin >> x;
    if(x >= a) { b = a; a = x; }
    else b = max(b, x);
  }
  cout << a + b;`
        : `  static long long a[200000];
  for(int i=0; i<n; ++i) cin >> a[i];
  long long ans = 0;
  for(int i=0; i<n; ++i)
    for(int j=i+1; j<n; ++j)
      ans = max(ans, a[i]+a[j]);
  cout << ans;`) +
      "\n}",
    samples: [
      {
        input: "5\n1 2 3 4 5",
        output: "9",
        explanation: fixed ? "5 + 4 = 9" : "",
      },
      {
        input: "3\n-5 -2 -8",
        output: fixed ? "-7" : "-10",
        explanation: fixed ? "-2 + -5 = -7" : "",
      },
    ],
    editorial: fixed
      ? "Scan once, inserting each value into the top two if it qualifies. Use negative infinity initially and retain ties. Print their sum. Time O(N), auxiliary space O(1)."
      : "Check all possible pairs and return the maximum sum. The algorithm works because all pairs are considered. The complexity is O(N).",
    proof: fixed
      ? "After each insertion the retained values are the two largest seen, since a new value only displaces a smaller or equal one. Any other pair is bounded by their sum."
      : "",
    strategy: fixed
      ? "Stress random arrays against brute force. Include minimum and maximum N, adversarial sorted and reversed inputs, duplicates, negative values, zero and overflow checks at both value limits."
      : "Generate small arrays containing only positive integers.",
    edges: fixed
      ? "N=2, N=200000, all equal, duplicate maxima, negative arrays."
      : "",
  });
}
