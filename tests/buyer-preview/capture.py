"""Optional local test only, using the Mac's existing Python 3.9 stdlib.
No delivery provider, secret, real sign-in link, forwarding or persistent store.
"""
import asyncore
import json
import smtplib
import smtpd
import sys
import threading
from email.message import EmailMessage
from email.parser import BytesParser
from email.policy import default

host = "127.0.0.1"
sender = "qa@example.invalid"
allowed = {"user%d@example.invalid" % i for i in (1, 2, 3)}
recipient = sys.argv[1]
if recipient not in allowed:
    raise ValueError("Not a synthetic mailbox")
subject = "Synthetic sign-in rehearsal"
link = "http://127.0.0.1:8507/collect/"
captured = []

class Sink(smtpd.SMTPServer):
    def process_message(self, peer, mailfrom, rcpttos, data, **kwargs):
        if peer[0] != host or mailfrom != sender or rcpttos != [recipient]:
            return "550 Local test only"
        msg = BytesParser(policy=default).parsebytes(data)
        if str(msg["To"]) != recipient or str(msg["Subject"]) != subject:
            return "550 Invalid envelope"
        if msg.get_content().strip() != link:
            return "550 Unexpected content"
        captured.append(dict(to=recipient, subject=subject, returnTo=link))

server = Sink((host, 0), None, data_size_limit=4096)
port = server.socket.getsockname()[1]
stop = threading.Event()
def serve():
    while not stop.is_set():
        asyncore.loop(timeout=0.05, count=1)

worker = threading.Thread(target=serve, daemon=True)
worker.start()
try:
    message = EmailMessage()
    message["From"], message["To"], message["Subject"] = sender, recipient, subject
    message.set_content(link)
    with smtplib.SMTP(host, port, local_hostname="localhost", timeout=4) as smtp:
        smtp.send_message(message)
    if len(captured) != 1:
        raise RuntimeError("Expected one captured message")
    print(json.dumps(captured[0]))
finally:
    stop.set()
    worker.join(1)
    server.close()
