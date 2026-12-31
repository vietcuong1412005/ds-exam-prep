#include <iostream>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int T;
    if (!(cin >> T)) return 0;

    while (T--) {
        int row[9] = {}, col[9] = {}, box[9] = {};
        bool valid = true;

        for (int i = 0; i < 9; ++i) {
            for (int j = 0; j < 9; ++j) {
                int x;
                cin >> x;
                if (x < 1 || x > 9) {
                    valid = false;
                    continue;
                }
                int bit = 1 << x;
                int b = (i / 3) * 3 + (j / 3);
                if ((row[i] & bit) || (col[j] & bit) || (box[b] & bit)) {
                    valid = false;
                }
                row[i] |= bit;
                col[j] |= bit;
                box[b] |= bit;
            }
        }

        cout << (valid ? 1 : 0) << '\n';
    }

    return 0;
}
