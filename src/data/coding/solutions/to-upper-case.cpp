#include <cctype>
#include <iostream>
#include <iterator>
#include <string>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string text((istreambuf_iterator<char>(cin)), istreambuf_iterator<char>());
    for (char& c : text) {
        c = static_cast<char>(toupper(static_cast<unsigned char>(c)));
    }
    cout << text;

    return 0;
}
