import urllib.request
import json

BASE_URL = "http://localhost:5000/api"

def request(path, method="GET", data=None, token=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    body = json.dumps(data).encode("utf-8") if data else None
    req = urllib.request.Request(f"{BASE_URL}{path}", data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        err_body = e.read().decode("utf-8")
        try:
            err_json = json.loads(err_body)
        except:
            err_json = {"raw": err_body}
        return e.code, err_json

print("Running Smart Manual End-to-End Smoke Test...")

# 1. Manager Login
status, res = request("/auth/login", method="POST", data={"email": "manager@company.com", "password": "password123"})
print(f"Manager Login Status: {status}")
assert status == 200, f"Manager login failed: {res}"
manager_token = res["token"]

# 2. Employee Login
status, res = request("/auth/login", method="POST", data={"email": "employee@company.com", "password": "password123"})
print(f"Employee Login Status: {status}")
assert status == 200, f"Employee login failed: {res}"
employee_token = res["token"]

# 3. Get Manuals as Employee
status, manuals = request("/manuals", token=employee_token)
print(f"Get Manuals Status: {status}, Manuals: {manuals}")
assert status == 200 and len(manuals) > 0
manual_id = manuals[0]["id"]

# 4. Get Sections
status, sections = request(f"/sections/manual/{manual_id}", token=employee_token)
print(f"Get Sections Status: {status}, Sections: {sections}")
assert status == 200 and len(sections) > 0
section_id = sections[0]["id"]

# 5. Get Quiz for Section 1
status, quiz = request(f"/quizzes/section/{section_id}", token=employee_token)
print(f"Get Quiz Status: {status}, Quiz: {quiz}")
assert status == 200
quiz_id = quiz["id"]
questions = quiz["questions"]

answers = {}
for q in questions:
    answers[q["id"]] = q["options"][0]["id"]

# Submit quiz
status, quiz_res = request(f"/quizzes/{quiz_id}/submit", method="POST", data={"answers": answers}, token=employee_token)
print(f"Quiz Submit Status: {status}, Result:", quiz_res)
assert status == 200

# 6. eSign acknowledgment
status, sign_res = request("/progress/acknowledge", method="POST", data={"manualId": manual_id, "signature": "Employee User"}, token=employee_token)
print(f"eSign Acknowledgment Status: {status}, Result:", sign_res)
assert status == 200

# 7. Check Manager Dashboard Progress
status, dash_data = request("/progress", token=manager_token)
print(f"Manager Dashboard Progress Status: {status}, Progress count: {len(dash_data['progress'])}, Acks: {len(dash_data['acknowledgments'])}")
assert status == 200 and len(dash_data['acknowledgments']) > 0

print("SMOKE TEST PASSED SUCCESSFULLY!")
