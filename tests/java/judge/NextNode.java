package judge;

public class NextNode {
    public int val;
    public NextNode left, right, next;
    public NextNode() {}
    public NextNode(int val) { this.val = val; }
    public NextNode(int val, NextNode left, NextNode right, NextNode next) { this.val = val; this.left = left; this.right = right; this.next = next; }
}
