#include <cctype>
#include <iostream>
#include <string>

using namespace std;

static constexpr long long MOD = 1000000007LL;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s;
    if (!getline(cin, s)) {
        cout << "NOT_CORRECT\n";
        return 0;
    }

    size_t pos = 0;
    const size_t n = s.size();

    auto skipSpaces = [&]() {
        while (pos < n && isspace(static_cast<unsigned char>(s[pos]))) {
            ++pos;
        }
    };

    auto parseNumber = [&](long long& val) -> bool {
        skipSpaces();
        if (pos >= n || !isdigit(static_cast<unsigned char>(s[pos]))) {
            return false;
        }
        val = 0;
        while (pos < n && isdigit(static_cast<unsigned char>(s[pos]))) {
            val = (val * 10 + (s[pos] - '0')) % MOD;
            ++pos;
        }
        return true;
    };

    auto parseTerm = [&](long long& val) -> bool {
        if (!parseNumber(val)) return false;
        while (true) {
            skipSpaces();
            if (pos < n && s[pos] == '*') {
                ++pos;
                long long rhs = 0;
                if (!parseNumber(rhs)) return false;
                val = (val * rhs) % MOD;
            } else {
                break;
            }
        }
        return true;
    };

    long long total = 0;
    bool ok = parseTerm(total);
    while (ok) {
        skipSpaces();
        if (pos < n && s[pos] == '+') {
            ++pos;
            long long term = 0;
            if (!parseTerm(term)) {
                ok = false;
                break;
            }
            total = (total + term) % MOD;
        } else {
            break;
        }
    }

    skipSpaces();
    if (!ok || pos != n) {
        cout << "NOT_CORRECT\n";
    } else {
        cout << total << '\n';
    }

    return 0;
}
