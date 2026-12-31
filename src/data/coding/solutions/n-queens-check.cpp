#include <iostream>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int T;
    if (!(cin >> T)) return 0;

    while (T--) {
        int n;
        cin >> n;

        vector<char> row(n, 0), col(n, 0), diag1(2 * n, 0), diag2(2 * n, 0);
        bool valid = true;

        for (int i = 0; i < n; ++i) {
            for (int j = 0; j < n; ++j) {
                int x;
                cin >> x;
                if (x == 1) {
                    int d1 = i - j + n - 1;
                    int d2 = i + j;
                    if (row[i] || col[j] || diag1[d1] || diag2[d2]) {
                        valid = false;
                    }
                    row[i] = col[j] = diag1[d1] = diag2[d2] = 1;
                }
            }
        }

        cout << (valid ? 1 : 0) << '\n';
    }

    return 0;
}
