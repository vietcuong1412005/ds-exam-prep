#include <algorithm>
#include <iostream>
#include <string>

using namespace std;

string addBigInt(const string& a, const string& b) {
    int i = static_cast<int>(a.size()) - 1;
    int j = static_cast<int>(b.size()) - 1;
    int carry = 0;
    string res;

    while (i >= 0 || j >= 0 || carry > 0) {
        int sum = carry;
        if (i >= 0) sum += a[i--] - '0';
        if (j >= 0) sum += b[j--] - '0';
        res.push_back(static_cast<char>('0' + (sum % 10)));
        carry = sum / 10;
    }

    while (res.size() > 1 && res.back() == '0') {
        res.pop_back();
    }

    reverse(res.begin(), res.end());
    return res;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string a, b;
    if (cin >> a >> b) {
        cout << addBigInt(a, b) << '\n';
    }
    return 0;
}
