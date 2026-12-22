def normalize(s):
    digits = "".join(ch for ch in s if ch.isdigit())
    return ("+" + digits) if s.strip().startswith("+") else digits
